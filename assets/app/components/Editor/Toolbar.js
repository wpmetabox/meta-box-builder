import { DropdownMenu, MenuGroup, MenuItem, Modal, Toolbar as T, ToolbarButton, ToolbarGroup } from '@wordpress/components';
import { useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { arrowDown, arrowUp, copy, copySmall, group, insertAfter, insertBefore, moreVertical, trash } from "@wordpress/icons";
import { Path, SVG } from '@wordpress/primitives';
import useClipboard from '../../hooks/useClipboard';
import getList, { copyField, createNewField, duplicateOf, takeFromClipboard } from '../../list-functions';
import AddFieldContent from '../AddFieldContent';
import ConditionalLogicMenuItems, { canHaveConditionalLogic } from '../ConditionalLogicMenuItems';

const cut = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path d="M8.2 14.2a2.6 2.6 0 1 0 .1 5.2 2.6 2.6 0 0 0-.1-5.2Zm7.6 0a2.6 2.6 0 1 0 .1 5.2 2.6 2.6 0 0 0-.1-5.2Z" />
		<Path d="m9.3 15.3 8.4-9.7 1.4 1.2-8.4 9.7a3.7 3.7 0 0 0-1.4-1.2Zm5.5.2L6.8 5.6 5.4 6.8l8 9.9a3.7 3.7 0 0 0 1.4-1.2Z" />
	</SVG>
);

const Toolbar = ( {
	show,
	field,
	insertField,
	indexOf,
	removeField,
	moveFieldUp,
	moveFieldDown,
	updateField,
} ) => {
	const canPaste = useClipboard( state => !!state.field );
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

	const actionCallback = name => () => {
		openModal();
		setAction( () => actionMap[ name ] );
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

	const duplicate = () => insertField( duplicateOf( field ), index() + 1 );
	const moveUp = () => moveFieldUp( field._id );
	const moveDown = () => moveFieldDown( field._id );

	const run = ( callback, onClose ) => () => {
		onClose();
		callback();
	};

	const copyTo = ( mode, onClose ) => run( () => {
		copyField( field, mode );
		window.mbbShowNotification( mode === 'cut'
			? __( 'Cut. Paste it in another field group, then save this one. Saved data is kept, but this field group will no longer have the field.', 'meta-box-builder' )
			: __( 'Copied.', 'meta-box-builder' )
		);
	}, onClose );

	return (
		<>
			<div className={ `mb-toolbar ${ show ? 'mb-toolbar--show' : '' }` }>
				<T label={ __( 'Toolbar', 'meta-box-builder' ) }>
					<ToolbarGroup>
						<ToolbarButton size="small" icon={ arrowUp } onClick={ moveUp } label={ __( 'Move up', 'meta-box-builder' ) } />
						<ToolbarButton size="small" icon={ arrowDown } onClick={ moveDown } label={ __( 'Move down', 'meta-box-builder' ) } />
					</ToolbarGroup>
					<ToolbarGroup>
						<ToolbarButton size="small" icon={ insertBefore } onClick={ actionCallback( 'addBefore' ) } label={ __( 'Add a field before', 'meta-box-builder' ) } />
						<ToolbarButton size="small" icon={ insertAfter } onClick={ actionCallback( 'addAfter' ) } label={ __( 'Add a field after', 'meta-box-builder' ) } />
						<ToolbarButton size="small" icon={ copy } onClick={ duplicate } label={ __( 'Duplicate', 'meta-box-builder' ) } />
					</ToolbarGroup>
					{
						field.type === 'group' && (
							<ToolbarGroup>
								<ToolbarButton
									icon={
										<svg className="mb-toolbar__icon" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
											<line x1="2" y1="13" x2="14" y2="13" />
											<line x1="2" y1="10.5" x2="14" y2="10.5" />
											<line x1="5" y1="5" x2="11" y2="5" />
											<line x1="8" y1="2" x2="8" y2="8" />
										</svg>
									}
									onClick={ actionCallback( 'addSubFieldBefore' ) }
									label={ __( 'Add a sub-field at the beginning', 'meta-box-builder' ) }
								/>
								<ToolbarButton
									icon={
										<svg className="mb-toolbar__icon" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
											<line x1="14" y1="3" x2="2" y2="3" />
											<line x1="14" y1="5.5" x2="2" y2="5.5" />
											<line x1="11" y1="11" x2="5" y2="11" />
											<line x1="8" y1="14" x2="8" y2="8" />
										</svg>
									}
									onClick={ actionCallback( 'addSubFieldAfter' ) }
									label={ __( 'Add a sub-field at the end', 'meta-box-builder' ) }
								/>
							</ToolbarGroup>
						)
					}
					<ToolbarGroup>
						<ToolbarButton isDestructive size="small" icon={ trash } onClick={ remove } label={ __( 'Remove', 'meta-box-builder' ) } />
					</ToolbarGroup>
					<ToolbarGroup>
						<DropdownMenu
							icon={ moreVertical }
							label={ __( 'Options', 'meta-box-builder' ) }
							toggleProps={ { size: 'small' } }
							popoverProps={ { variant: undefined } } // Use the default popover style, not the toolbar one.
						>
							{ ( { onClose } ) => (
								<>
									<MenuGroup>
										<MenuItem icon={ copySmall } onClick={ copyTo( 'copy', onClose ) }>
											{ __( 'Copy field', 'meta-box-builder' ) }
										</MenuItem>
										<MenuItem icon={ cut } onClick={ copyTo( 'cut', onClose ) }>
											{ __( 'Cut field', 'meta-box-builder' ) }
										</MenuItem>
									</MenuGroup>
									{
										canPaste &&
										<MenuGroup>
											<MenuItem icon={ insertBefore } onClick={ run( () => insertField( takeFromClipboard(), index() ), onClose ) }>
												{ __( 'Paste field before', 'meta-box-builder' ) }
											</MenuItem>
											<MenuItem icon={ insertAfter } onClick={ run( () => insertField( takeFromClipboard(), index() + 1 ), onClose ) }>
												{ __( 'Paste field after', 'meta-box-builder' ) }
											</MenuItem>
											{
												field.type === 'group' &&
												<MenuItem icon={ group } onClick={ run( () => subList().insertField( takeFromClipboard() ), onClose ) }>
													{ __( 'Paste as sub-field', 'meta-box-builder' ) }
												</MenuItem>
											}
										</MenuGroup>
									}
									{
										canHaveConditionalLogic( field ) &&
										<ConditionalLogicMenuItems field={ field } updateField={ updateField } onClose={ onClose } />
									}
								</>
							) }
						</DropdownMenu>
					</ToolbarGroup>
				</T>
			</div>
			{
				isOpen && (
					<Modal focusOnMount="firstContentElement" title={ __( 'Add a new field', 'meta-box-builder' ) } size="large" onRequestClose={ closeModal }>
						<AddFieldContent addField={ action } onSelect={ closeModal } />
					</Modal>
				)
			}
		</>
	);
};

export default Toolbar;