import { Modal } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import AddFieldContent from '../components/AddFieldContent';
import getList, { createNewField, duplicateOf } from '../list-functions';

// Actions that the field toolbar and the structure panel share.
const useFieldActions = ( { field, insertField, indexOf, removeField } ) => {
	const [ insertNew, setInsertNew ] = useState( null );
	const closeModal = () => setInsertNew( null );

	const index = () => indexOf( field._id );
	const subList = () => getList( field._id ).getState();
	const inserts = {
		before: type => insertField( createNewField( type ), index() ),
		after: type => insertField( createNewField( type ), index() + 1 ),
		subFieldBefore: type => subList().insertField( createNewField( type ), 0 ),
		subFieldAfter: type => subList().insertField( createNewField( type ) ),
	};

	const remove = () => {
		let message = __( 'Do you really want to remove this field? Removing this field does NOT remove its data in the database.', 'meta-box-builder' );
		if ( MbbApp.extensions.aio ) {
			message += ' ' + __( 'To remove the data from the database, please go to Meta Box > Tools.', 'meta-box-builder' );
		}

		if ( confirm( message ) ) {
			removeField( field._id );
		}
	};

	return {
		// Open the modal to select a field type, then insert the new field at the place.
		addField: place => setInsertNew( () => inserts[ place ] ),
		duplicate: () => insertField( duplicateOf( field ), index() + 1 ),
		remove,
		addFieldModal: insertNew && (
			<Modal focusOnMount="firstContentElement" title={ __( 'Add a new field', 'meta-box-builder' ) } size="large" onRequestClose={ closeModal }>
				<AddFieldContent addField={ insertNew } onSelect={ closeModal } />
			</Modal>
		),
	};
};

export default useFieldActions;
