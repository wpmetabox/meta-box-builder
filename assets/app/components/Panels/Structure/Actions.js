import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from "@wordpress/i18n";
import { arrowDown, arrowUp, copy, insertAfter, insertBefore, moreVertical, trash } from "@wordpress/icons";
import ClipboardMenuItems from '../../ClipboardMenuItems';
import ConditionalLogicMenuItems, { canHaveConditionalLogic } from '../../ConditionalLogicMenuItems';
import useFieldActions from '../../../hooks/useFieldActions';

const Actions = ( { field, insertField, indexOf, removeField, moveFieldUp, moveFieldDown, updateField } ) => {
	const { addField, duplicate, remove, addFieldModal } = useFieldActions( { field, insertField, indexOf, removeField } );

	const run = ( onClose, callback ) => () => {
		onClose();
		callback();
	};

	return (
		// Prevent selecting the field when selecting an action.
		<div onClick={ e => e.stopPropagation() }>
			<DropdownMenu className="og-item__actions" icon={ moreVertical } label={ __( 'Select an action', 'meta-box-builder' ) }>
				{
					( { onClose } ) => (
						<>
							<MenuGroup>
								<MenuItem icon={ insertBefore } onClick={ run( onClose, () => addField( 'before' ) ) }>
									{ __( 'Add a field before', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ insertAfter } onClick={ run( onClose, () => addField( 'after' ) ) }>
									{ __( 'Add a field after', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ copy } onClick={ run( onClose, duplicate ) }>
									{ __( 'Duplicate', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
							{
								field.type === 'group' && (
									<MenuGroup>
										<MenuItem icon={ insertBefore } onClick={ run( onClose, () => addField( 'subFieldBefore' ) ) }>
											{ __( 'Add a sub-field at the beginning', 'meta-box-builder' ) }
										</MenuItem>
										<MenuItem icon={ insertAfter } onClick={ run( onClose, () => addField( 'subFieldAfter' ) ) }>
											{ __( 'Add a sub-field at the end', 'meta-box-builder' ) }
										</MenuItem>
									</MenuGroup>
								)
							}
							<ClipboardMenuItems field={ field } insertField={ insertField } indexOf={ indexOf } onClose={ onClose } />
							{
								canHaveConditionalLogic( field ) && (
									<ConditionalLogicMenuItems field={ field } updateField={ updateField } onClose={ onClose } />
								)
							}
							<MenuGroup>
								<MenuItem icon={ arrowUp } onClick={ run( onClose, () => moveFieldUp( field._id ) ) }>
									{ __( 'Move up', 'meta-box-builder' ) }
								</MenuItem>
								<MenuItem icon={ arrowDown } onClick={ run( onClose, () => moveFieldDown( field._id ) ) }>
									{ __( 'Move down', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
							<MenuGroup>
								<MenuItem isDestructive icon={ trash } onClick={ run( onClose, remove ) }>
									{ __( 'Remove', 'meta-box-builder' ) }
								</MenuItem>
							</MenuGroup>
						</>
					)
				}
			</DropdownMenu>
			{ addFieldModal }
		</div>
	);
};

export default Actions;