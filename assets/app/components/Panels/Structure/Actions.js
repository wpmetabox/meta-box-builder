import { DropdownMenu, MenuGroup, MenuItem, Modal } from '@wordpress/components';
import { useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { arrowDown, arrowUp, copy, insertAfter, insertBefore, moreVertical, trash } from "@wordpress/icons";
import getList, { createNewField, duplicateOf } from '../../../list-functions';
import AddFieldContent from '../../AddFieldContent';
import ConditionalLogicMenuItems, { canHaveConditionalLogic } from '../../ConditionalLogicMenuItems';

const Actions = ( { field, insertField, indexOf, removeField, moveFieldUp, moveFieldDown, updateField } ) => {
	const [ action, setAction ] = useState( () => () => {} );
	const [ isOpen, setOpen ] = useState( false );
	const openModal = () => setOpen( true );
	const closeModal = () => setOpen( false );

	const index = () => indexOf( field._id );
	const subList = () => getList( field._id ).getState();

	const actionMap = {
		addBefore: type => insertField( createNewField( type ), index() ),
		addAfter: type => insertField( createNewField( type ), index() + 1 ),
	};

	if ( field.type === 'group' ) {
		actionMap.addSubFieldBefore = type => subList().insertField( createNewField( type ), 0 );
		actionMap.addSubFieldAfter = type => subList().insertField( createNewField( type ) );
	}

	const actionCallback = ( closeMenu, name ) => () => {
		closeMenu();
		openModal();
		setAction( () => actionMap[ name ] );
	};

	const duplicate = closeMenu => () => {
		closeMenu();
		insertField( duplicateOf( field ), index() + 1 );
	};

	const remove = closeMenu => () => {
		closeMenu();

		let message = __( 'Do you really want to remove this field? Removing this field does NOT remove its data in the database.', 'meta-box-builder' );
		if ( MbbApp.extensions.aio ) {
			message += ' ' + __( 'To remove the data from the database, please go to Meta Box > Tools.', 'meta-box-builder' );
		}

		if ( confirm( message ) ) {
			removeField( field._id );
		}
	};

	const moveUp = closeMenu => () => {
		closeMenu();
		moveFieldUp( field._id );
	};

	const moveDown = closeMenu => () => {
		closeMenu();
		moveFieldDown( field._id );
	};

	return (
		// Prevent selecting the field when selecting an action.
		<div onClick={ e => e.stopPropagation() }>
			<DropdownMenu className="og-item__actions" icon={ moreVertical } label={ __( 'Select an action', 'meta-box-builder' ) }>
				{
					( { onClose } ) => (
						<>
							<MenuGroup>
								<MenuItem icon={ insertBefore } onClick={ actionCallback( onClose, 'addBefore' ) }>
									{ __( 'Add a field before', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ insertAfter } onClick={ actionCallback( onClose, 'addAfter' ) }>
									{ __( 'Add a field after', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ copy } onClick={ duplicate( onClose ) }>
									{ __( 'Duplicate', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
							{
								field.type === 'group' && (
									<MenuGroup>
										<MenuItem icon={ insertBefore } onClick={ actionCallback( onClose, 'addSubFieldBefore' ) }>
											{ __( 'Add a sub-field at the beginning', 'meta-box-builder' ) }
										</MenuItem>
										<MenuItem icon={ insertAfter } onClick={ actionCallback( onClose, 'addSubFieldAfter' ) }>
											{ __( 'Add a sub-field at the end', 'meta-box-builder' ) }
										</MenuItem>
									</MenuGroup>
								)
							}
							{
								canHaveConditionalLogic( field ) && (
									<ConditionalLogicMenuItems field={ field } updateField={ updateField } onClose={ onClose } />
								)
							}
							<MenuGroup>
								<MenuItem icon={ arrowUp } onClick={ moveUp( onClose ) }>
									{ __( 'Move up', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ arrowDown } onClick={ moveDown( onClose ) }>
									{ __( 'Move down', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
							<MenuGroup>
								<MenuItem isDestructive icon={ trash } onClick={ remove( onClose ) }>
									{ __( 'Remove', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
						</>
					)
				}
			</DropdownMenu>
			{
				isOpen && (
					<Modal focusOnMount="firstContentElement" title={ __( 'Add a new field', 'meta-box-builder' ) } size="large" onRequestClose={ closeModal }>
						<AddFieldContent addField={ action } onSelect={ closeModal } />
					</Modal>
				)
			}
		</div>
	);
};

export default Actions;